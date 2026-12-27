"""The old sugar refinery on Vancouver's harbour for City Drive: its long front of arched windows in sooty grey brick, the rust-streaked steel blocks
over it, the pair of concrete silos, and the raw sugar's shed with the conveyors to the dock.
  python sugar.py OUT vancouver-sugar [preview]
x to the east, z to the south, from 49.2844, -123.0813; y 0 its ground (3.6 m over the sea). Metres.
Where each part stands and how high is off Canada's 1 m lidar; what each looks like is off photos, looked at only. No names."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from brickwork import bar as block, edge  # noqa: E402
from coalport import gallery, house  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import Kit, shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402
from sulphur import bar, guard, ribbed  # noqa: E402

GROUND = 3.6
G = lambda h: h - GROUND  # noqa: E731
STREET = G(5.4)                                                                              # the street on its south side is higher


def bricks(name, colour, soot, much, spread=0.10):
    """Brick in courses, each its own shade, soot washed down over it; 4 m to the tile."""
    rnd = np.random.default_rng(17)
    N = 768
    y, x = np.mgrid[0:N, 0:N]
    course = y * 48 // N
    along = (x + (course % 2) * 21) % N
    shades = rnd.normal(0, spread, (48, 18))
    c = np.ones((N, N, 3)) * rgb(colour) * (1 + shades[course, along * 18 // N])[..., None]
    c *= np.where((y % 16 < 2) | (along % (N / 18) < 2), 0.8, 1.0)[..., None]
    wash = np.clip(noise((N, N), 260, 40, rnd) * 0.2 + noise((N, N), 190, 190, rnd) * 0.16 + 0.42, 0, 1)
    c += (rgb(soot) - c) * (wash * much)[..., None]
    return picture(name, np.clip(c, 0, 1), 0.95)


def stained(name, colour, rust, much):
    """Old corrugated steel: its ribs, and rust run down from every sheet's join; 8 m to the tile."""
    rnd = np.random.default_rng(23)
    N = 512
    y, x = np.mgrid[0:N, 0:N]
    c = np.ones((N, N, 3)) * rgb(colour) * (1 + 0.08 * np.sin(x / N * 2 * math.pi * 20))[..., None]
    c *= (1 + 0.05 * noise((N, N), 70, 60, rnd))[..., None]
    runs = np.clip(noise((N, N), 150, 4, rnd) * 0.5 + noise((N, N), 90, 34, rnd) * 0.4 - 0.15, 0, 1)
    c += (rgb(rust) - c) * (runs * much)[..., None]
    c = np.where(((x % 128 < 3) | (y % 256 < 2))[..., None], c * 0.72, c)
    return picture(name, np.clip(c, 0, 1), 0.7, 0.05)


def poured(name):
    """The silos' concrete: the rings it was poured in, and the pale lime that has come out of its cracks; 14 m to the tile."""
    rnd = np.random.default_rng(29)
    N = 768
    y, x = np.mgrid[0:N, 0:N]
    c = np.ones((N, N, 3)) * rgb(0xa9aaa4) * (1 + 0.035 * noise((N, N), 90, 30, rnd) + 0.02 * noise((N, N), 4, 4, rnd))[..., None]
    c *= (1 - 0.10 * np.clip(noise((N, N), 240, 9, rnd), 0, 1.5))[..., None]
    c *= np.where(y % 64 < 2, 0.92, 1.0)[..., None]
    for _ in range(26):                                                                      # cracks, wandering down
        cx, cy = rnd.uniform(0, N), int(rnd.uniform(0, N))
        for i in range(int(rnd.uniform(60, 330))):
            cx += rnd.normal(0, 0.9)
            a, b = (cy + i) % N, int(cx) % N
            c[a, b] = c[a, (b + 1) % N] = rgb(0xd2d3cc)
    return picture(name, np.clip(c, 0, 1), 0.95)


def lights():
    """Four windows in a strip: maroon frames of two lights, one with its upper panes tipped out, one boarded, all dusty."""
    rnd = np.random.default_rng(3)
    H, W = 256, 768
    c = np.zeros((H, W, 3))
    for i in range(4):
        a = c[:, 192 * i:192 * (i + 1)]
        y, x = np.mgrid[0:H, 0:192]
        g = rgb(0x8b979c) + (rgb(0x33393b) - rgb(0x8b979c)) * np.clip(y / 240, 0, 1)[..., None] ** 0.8
        g = g * (1 + 0.14 * noise((H, 192), 40, 30, rnd))[..., None]
        if i == 1:
            g = np.where((y > 118)[..., None], rgb(0x15181a), g)
        if i == 3:
            g = np.where((x > 96)[..., None], rgb(0x4d5557), g * 0.8)
        a[:] = g
        a[(x < 13) | (x > 178) | (np.abs(x - 96) < 7) | (np.abs(y - 112) < 5) | (y > 244)] = rgb(0x71403a)
        a[(y < 20) | (x < 5)] *= 0.55
    return picture("sg_lights", np.clip(c, 0, 1), 0.35)


def refinery(name):
    k, roll = Kit(), random.Random(4)
    m = lambda n, *a: mat("sg_" + n, *a)  # noqa: E731
    p = dict(steel=m("steel", 0x9a9c96, 0.6, 0.2), grey=m("grey", 0x8a8b86, 0.9), belt=m("belt", 0x2a2a2b, 0.95), conc=m("conc", 0x9c9a92, 0.95), yellow=m("rail", 0x8a8d88, 0.7))
    tar, dark, sill, white = m("tar", 0x6f706e, 0.95), m("dark", 0x202326, 0.8), m("sill", 0x6d695f, 0.95), m("sash", 0xcfd2cd, 0.6)
    pipe, soot, duct = m("pipe", 0x4d6a5f, 0.6, 0.1), m("sooty", 0x5a5549, 0.95), m("duct", 0xb2b5b4, 0.4, 0.5)
    brick, cream = Skin(bricks("sg_brick", 0x9f9886, 0x57534a, 0.5), 4.0), Skin(bricks("sg_cream", 0xd9ceaa, 0x85745a, 0.42, 0.05), 4.0)
    ochre, pale = Skin(stained("sg_ochre", 0xe3cc98, 0x86663f, 0.8), 8.0), Skin(stained("sg_pale", 0xddd2ac, 0x7a6549, 0.5), 8.0)
    brown, teal = Skin(stained("sg_brown", 0x57433b, 0x2c2220, 0.6), 8.0), Skin(ribbed("sg_teal", 0x69a294), 6.0)
    shed, silo, pane = Skin(stained("sg_shed", 0xaeb0ab, 0x7c6b58, 0.55), 8.0), Skin(poured("sg_silo"), 14.0), Skin(lights(), 1.0)

    def flat(material, ring, y):
        """A flat roof over a plan going round clockwise as seen from above; its triangles fan from a corner that sees them all."""
        for i in range(1, len(ring) - 1):
            k.poly(material, (ring[0][0], y, ring[0][1]), (ring[i + 1][0], y, ring[i + 1][1]), (ring[i][0], y, ring[i][1]))

    def plain(skin, F, y0, y1):
        h = F.long / 2
        skin.poly(F(h, y0), F(-h, y0), F(-h, y1), F(h, y1))

    def hall(skin, x0, x1, z0, z1, y0, y1, top=tar, rim=0.5):
        ring = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
        for i, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
            F = edge(a, b)
            plain(skin, F, y0, y1)
            if rim:                                                                          # (two of them between the other two, not through them)
                k.box(p["grey"] if top is tar else top, (F.long + (-0.8 if i % 2 else 0.2), rim, 0.5), (0, y1 - rim + 0.25, -0.15), F)
        flat(top, ring, y1 - 0.15)
        return [edge(a, b) for a, b in zip(ring, ring[1:] + ring[:1])]

    def glaze(F, s, w, y0, y1, d, which=None):
        """A pane of the picture of windows across an opening."""
        i, u = len(pane.pts), (which if which is not None else roll.choice((0, 0, 0, 2, 2, 1, 3))) / 4
        pane.pts += [F(s + w / 2, y0, d), F(s - w / 2, y0, d), F(s - w / 2, y1, d), F(s + w / 2, y1, d)]
        pane.at += [(u + 0.002, 0.0), (u + 0.248, 0.0), (u + 0.248, 1.0), (u + 0.002, 1.0)]
        pane.faces.append((i, i + 1, i + 2, i + 3))

    def row(skin, F, s0, s1, y0, y1, wins, wide, sill_, spring, rise, deep=0.32, hood=True, blind=()):
        """A storey of wall with arched openings cut in it at each s in wins: the wall round them, their reveals, sills, hoods and glass."""
        n = 3
        r = (wide * wide / 4 + rise * rise) / (2 * rise)                                     # the arch: part of a circle
        half = math.asin(min(1.0, wide / 2 / r))
        arc = [(r * math.sin(half * (2 * i / n - 1)), spring + rise - r + r * math.cos(half * (2 * i / n - 1))) for i in range(n + 1)]
        head = spring + rise + 0.12
        q = lambda a, b, c, d: skin.poly(F(b, c), F(a, c), F(a, d), F(b, d))  # noqa: E731
        q(s0, s1, y0, sill_)
        q(s0, s1, head, y1)
        at = s0
        for i, s in enumerate(wins):
            q(at, s - wide / 2, sill_, head)
            at = s + wide / 2
            for (a, h0), (b, h1) in zip(arc, arc[1:]):
                skin.poly(F(s + b, h1), F(s + a, h0), F(s + a, head), F(s + b, head))
                skin.poly(F(s + a, h0), F(s + b, h1), F(s + b, h1, -deep), F(s + a, h0, -deep))
            if i in blind:                                                                   # bricked up
                skin.poly(F(s + wide / 2, sill_, -0.1), F(s - wide / 2, sill_, -0.1), *[F(s + a, h, -0.1) for a, h in arc])
            else:
                for e in (-1, 1):
                    c = [F(s + e * wide / 2, sill_), F(s + e * wide / 2, spring), F(s + e * wide / 2, spring, -deep), F(s + e * wide / 2, sill_, -deep)]
                    skin.poly(*(c if e < 0 else c[::-1]))
                glaze(F, s, wide, sill_, spring + rise, -deep)
            a, b, y, d = s - wide / 2 - 0.12, s + wide / 2 + 0.12, sill_, 0.2                 # its sill: front, top, underside
            k.poly(sill, F(b, y - 0.16, d), F(a, y - 0.16, d), F(a, y, d), F(b, y, d))
            k.poly(sill, F(b, y, d), F(a, y, d), F(a, y + 0.02, -deep), F(b, y + 0.02, -deep))
            k.poly(sill, F(a, y - 0.16, d), F(b, y - 0.16, d), F(b, y - 0.16, 0), F(a, y - 0.16, 0))
            if hood:                                                                         # a ring of headers over it, blacker than the wall
                big = [(a * (1 + 0.36 / r), h + 0.3 * math.cos(a / r)) for a, h in arc]
                for a, b, c, d in zip(arc, arc[1:], big[1:], big):
                    k.poly(soot, F(s + b[0], b[1], 0.07), F(s + a[0], a[1], 0.07), F(s + d[0], d[1], 0.07), F(s + c[0], c[1], 0.07))
        q(at, s1, sill_, head)

    def front(skin, F, wins, foot, wide=1.35, low=None, blind=0.0, top=G(23.95)):
        """The old brick works' wall: a tall lower storey of narrow arches on a plinth, five of windows over it, a corbelled eave."""
        h = F.long / 2
        base = foot + 4.9
        low = low or wins[::1]
        row(skin, F, -h, h, foot - 2.0, base, low, wide * 0.86, foot + 1.35, foot + 3.7, 0.5, blind=[i for i in range(len(low)) if roll.random() < 0.28])
        k.box(p["conc"], (F.long + 0.1, 2.9, 0.3), (0, foot - 2.0, 0.0), F)
        tall = (top - 0.75 - base) / 5
        for i in range(5):
            y = base + tall * i
            row(skin, F, -h, h, y, y + tall, wins, wide, y + 0.42, y + tall - 0.72, 0.28, blind=[j for j in range(len(wins)) if roll.random() < blind])
            if i:
                block(skin, F, -h, h, y - 0.12, y + 0.1, 0, 0.07)
        plain(skin, F, top - 0.75, top + 0.5)
        for y, d in ((top - 0.75, 0.12), (top - 0.45, 0.24), (top - 0.15, 0.36)):            # the eave, course on course
            block(skin, F, -h - d, h + d, y, y + 0.3, 0, d)
        k.box(tar, (F.long + 0.9, 0.18, 0.95), (0, top + 0.15, 0.03), F)
        for e in (-1, 1):
            block(skin, F, e * h - 0.55, e * h + 0.55, foot, top - 0.75, 0, 0.14)

    # The brick works along the street: a kinked front, and its ends.
    ring = [(-85, 131), (-27, 131), (-27, 113), (2, 113), (2, 108), (62, 108), (62, 125), (-50, 148), (-85, 151)]
    long = edge((62, 125), (-50, 148))
    pairs = [s for i in range(27) for c in (-long.long / 2 + 3.4 + i * 4.15,) for s in (c - 0.95, c + 0.95)]
    front(brick, long, pairs, STREET, low=[-long.long / 2 + 2.6 + i * 2.62 for i in range(42)])
    west = edge((-50, 148), (-85, 151))
    front(brick, west, [-14.8] + [-11.6 + i * 1.86 for i in range(13)] + [14.8], STREET, low=[-14.8 + i * 2.69 for i in range(12)])
    front(brick, edge((-85, 151), (-85, 131)), [-7.2 + i * 3.6 for i in range(5)], STREET - 0.4, blind=0.42)
    front(brick, edge((62, 108), (62, 125)), [-6.0 + i * 3.0 for i in range(5)], STREET, blind=0.15)
    for a, b in zip(ring[:5], ring[1:6]):                                                    # the yard's side of it, painted cream long ago
        F = edge(a, b)
        plain(cream, F, -1.5, G(24.4))
        n = int(F.long / 4.2)
        for y in (5.0, 9.4, 13.8, 17.8) if n else ():
            for i in range(n):
                if roll.random() < 0.6:
                    s = (i + 0.5) * F.long / n - F.long / 2
                    glaze(F, s, 1.6, y, y + 1.9, 0.03)
                    k.box(sill, (1.9, 0.14, 0.3), (s, y - 0.14, 0.05), F)
        k.box(tar, (F.long + 0.3, 0.2, 0.7), (0, G(24.4), -0.2), F)
    for quad in ([(-85, 131), (-27, 131), (-50, 148), (-85, 151)], [(-27, 131), (-27, 113), (2, 113), (62, 125), (-50, 148)], [(2, 108), (62, 108), (62, 125), (2, 113)]):
        flat(tar, quad, G(24.0))
    for i in range(16):                                                                      # what lies about on its roof
        x = -80 + i * 9
        z = 144 - max(0, x + 50) * 0.2
        if not (-76 < x < -44 or 0 < x < 27):
            k.box(p["steel"], (1.8, 1.3, 1.6), (x, G(24.0), z))
    # The awning at its west end, over the siding, and downpipes on its front.
    F = west
    k.box(dark, (6.4, 0.5, 3.6), (14.2, STREET + 5.0, 1.8), F)
    for s in (-17.0, 0.2, 17.2):
        k.pipe(soot, [F(s, STREET, 0.28), F(s, G(23.0), 0.28)], 0.12, 6)
    for i in range(6):
        s = -48 + i * 19.3
        k.pipe(soot, [long(s, STREET, 0.25), long(s, G(23.0), 0.25)], 0.11, 6)
    # Two steel houses on its roof: a gabled one at the west end, a long one with a ridge on the east.
    for x0, x1, z0, z1, eave, ridge, skin in ((-76, -45, 131.4, 143.6, 29.4, 34.0, pale), (1, 26, 107.5, 131, 31.4, 33.2, pale)):
        zm = (z0 + z1) / 2
        for (a, b) in (((x0, z0), (x1, z0)), ((x1, z1), (x0, z1))):
            plain(skin, edge(a, b), G(23.5), G(eave))
        for x, f in ((x0, 1), (x1, -1)):
            q = [(x, G(23.5), z1), (x, G(23.5), z0), (x, G(eave), z0), (x, G(ridge), zm), (x, G(eave), z1)]
            skin.poly(*(q[::-1] if f > 0 else q))
        for f in (-1, 1):
            z = zm + f * ((z1 - z0) / 2 + 0.35)
            c = [(x0 - 0.35, G(eave) - 0.15, z), (x1 + 0.35, G(eave) - 0.15, z), (x1 + 0.35, G(ridge) + 0.08, zm), (x0 - 0.35, G(ridge) + 0.08, zm)]
            k.poly(p["steel"], *(c if f > 0 else c[::-1]))
            k.poly(p["steel"], *(c[::-1] if f > 0 else c))
    F = edge((26, 131), (1, 131))
    for i in range(5):
        k.box(dark, (1.7, 1.5, 0.12), (-9.6 + i * 4.8, G(28), 0.02), F)

    def louvres(F, places, w=1.7, h=1.9):
        for s, y in places:
            k.box(dark, (w, h, 0.14), (s, G(y), 0.02), F)
            k.box(sill, (w + 0.3, 0.14, 0.3), (s, G(y) - 0.14, 0.06), F)

    def sashes(F, places, w=1.7, h=2.4):
        for s, y in places:
            k.box(m("glass", 0x53656c, 0.3, 0.1), (w, h, 0.10), (s, G(y), 0.02), F)
            for a, b, c, d in ((w + 0.24, 0.14, 0, h), (w + 0.24, 0.14, 0, -0.14), (0.12, h, -w / 2, 0), (0.12, h, w / 2, 0), (0.09, h, 0, 0), (w, 0.09, 0, h * 0.5)):
                k.box(white, (a, b, 0.2), (s + c, G(y) + d, 0.04), F)

    # The pan house, the tallest: ochre steel run with rust, three windows to a floor, a black rim; a cabin on its roof.
    n, e, s_, w_ = hall(ochre, -60, -32, 55.5, 90, -1.0, G(46.4), tar, 0.6)
    for F in (n, e, w_):
        k.box(soot, (F.long + 0.3, 0.7, 0.2), (0, G(45.9), 0.1), F)
    sashes(w_, [(s, y) for s in (15.0, 9.6, 4.2, -1.2) for y in (43.0, 36.4, 29.8, 23.2) if roll.random() < 0.9])
    sashes(n, [(s, y) for s in (-10.5, -4.0, 3.0, 10.0) for y in (43.0, 36.4, 29.8, 23.2, 16.6) if roll.random() < 0.85])
    sashes(e, [(s, y) for s in (-14, -7.5, -1, 5.5, 12) for y in (43.0, 36.4, 29.8, 23.2) if roll.random() < 0.8])
    louvres(n, [(-9, 7), (0, 7), (9, 7)], 3.4, 4.0)
    ns = hall(pale, -55, -37.5, 62, 83, G(46.0), G(49.4), tar, 0.4)
    for F in ns:
        for i in range(int(F.long / 4)):
            k.box(dark, (2.4, 1.1, 0.12), ((i + 0.5) * 4 - F.long / 2, G(47.4), 0.02), F)
    hall(pale, -38.5, -32.4, 56, 68, G(46.0), G(49.0), tar, 0.3)
    # Behind it the char house: cream brick to its waist, cream steel over that, two brown bands at its head, a brown stair at its corner.
    def banded(x0, x1, z0, z1, high):
        for sk, y0, y1 in ((cream, -1.0, G(18.6)), (pale, G(18.6), G(high - 6.4)), (brown, G(high - 6.4), G(high - 3.3)), (pale, G(high - 3.3), G(high - 2.4)), (brown, G(high - 2.4), G(high))):
            r = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
            fs = [edge(a, b) for a, b in zip(r, r[1:] + r[:1])]
            for F in fs:
                plain(sk, F, y0, y1)
        for F in fs:
            k.box(tar, (F.long + 0.3, 0.3, 0.6), (0, G(high) - 0.1, -0.1), F)
            k.box(p["conc"], (F.long + 0.1, 0.35, 0.24), (0, G(18.4), 0.05), F)
        flat(tar, r, G(high) - 0.05)
        return fs
    n, e, s_, w_ = banded(-62, -34, 90, 110, 45.0)
    louvres(w_, [(3.4, y) for y in (41.6, 35.2, 28.0, 23.2)])
    louvres(s_, [(s, y) for s in (-9, -3, 3, 9) for y in (41.4, 34.5, 28.0, 21.5) if roll.random() < 0.75])
    sashes(w_, [(3.4, 14.4), (3.4, 9.6)], 1.7, 2.2)
    sashes(s_, [(s, y) for s in (-9, -3, 3, 9) for y in (14.4, 9.6)], 1.7, 2.2)
    hall(brown, -62.3, -57.2, 105, 110.3, G(38.6), G(48.6), dark, 0.4)
    hall(pale, -54, -41, 92, 102.5, G(44.5), G(51.0), tar, 0.4)
    for z in (100.6, 104.2):                                                                 # drains down its face, dark green
        k.pipe(pipe, [(-62.35, G(32), z), (-62.35, G(5.4), z)], 0.2, 7)
    for y in (31.0, 19.6, 12.0):
        k.pipe(pipe, [(-62.35, G(y), 104.2), (-62.35, G(y), 108.4)], 0.17, 7)
    n, e, s_, w_ = banded(-34, -7, 93.5, 112.5, 41.0)
    louvres(s_, [(s, y) for s in (-10, -4.5, 1, 6.5, 11) for y in (37.6, 31, 26) if roll.random() < 0.7])
    louvres(e, [(s, y) for s in (-6, 0, 6) for y in (37.6, 31, 24) if roll.random() < 0.7])
    sashes(e, [(s, y) for s in (-6, 0, 6) for y in (14.4, 9.6)], 1.7, 2.2)
    hall(pale, -31, -14, 102, 107.5, G(40.6), G(42.9), tar, 0.3)
    # Lower blocks at their feet.
    n, e, s_, w_ = hall(cream, -32, -6.5, 68.5, 93.5, -1.0, G(19.3), tar, 0.5)
    sashes(n, [(s, y) for s in (-9, -4.5, 0, 4.5, 9) for y in (14.6, 9.4)])
    louvres(n, [(-7, 4.4), (5, 4.4)], 3.6, 3.4)
    hall(pale, -7.5, -2, 79.5, 92, -1.0, G(21.8), tar, 0.3)
    n, e, s_, w_ = hall(cream, -45, -27, 125, 131.2, -0.5, G(20.3), tar, 0.4)
    louvres(w_, [(0, 15), (0, 9)])
    sashes(n, [(-5, 14.5), (0, 14.5), (5, 14.5), (-5, 9), (5, 9)], 1.7, 1.8)
    hall(cream, -40, -27, 113, 125, -0.5, G(10), tar, 0.4)
    hall(brown, -76, -67, 119, 131, 0.0, G(12), tar, 0.3)
    for i in range(9):                                                                       # vents on the roofs
        x, z, y = ((-52, 58, 46.3), (-46, 87, 46.3), (-36, 86, 46.3), (-26, 74, 19.2), (-18, 84, 19.2), (-12, 72, 19.2), (-24, 98, 40.9), (-12, 97, 40.9), (-58, 93, 44.9))[i]
        k.pipe(duct, [(x, G(y), z), (x, G(y) + 1.6, z)], 0.55, 8)
        k.turned(duct, [(0.95, G(y) + 1.5), (0.95, G(y) + 1.8), (0.0, G(y) + 2.4)], 8, (x, 0, z))
    for x, z, y0, y1 in ((-31, 78, 19, 47.5), (-31, 84, 19, 47.5)):
        k.pipe(duct, [(x + 0.4, G(y0), z), (x + 0.4, G(y1), z), (x - 1.2, G(y1) + 1.2, z), (x - 3, G(y1), z)], 0.5, 8)
    # The two silos, a wall between them, and the box on their heads.
    N = 40
    for x, z, r in ((-75.2, 75.6, 6.9), (-75.6, 94.6, 6.9)):
        c = [(x + r * math.cos(2 * math.pi * i / N), z + r * math.sin(2 * math.pi * i / N)) for i in range(N)]
        i0 = len(silo.pts)
        for i in range(N + 1):                                                               # one picture round it, not a new one each facet
            for y in (-1.5, G(47.8)):
                silo.pts.append((c[i % N][0], y, c[i % N][1]))
                silo.at.append((-2 * math.pi * r * i / N / 14.0 + z * 0.03, y / 14.0))
        silo.faces += [(i0 + i * 2, i0 + i * 2 + 1, i0 + i * 2 + 3, i0 + i * 2 + 2) for i in range(N)]
        k.turned(p["grey"], [(r + 0.02, G(47.5)), (r + 0.18, G(47.5)), (r + 0.18, G(47.95)), (r - 0.3, G(47.95)), (r - 0.3, G(47.5)), (0, G(47.6))], N, (x, 0, z))
    n, e, s_, w_ = hall(silo, -80.4, -70.4, 79, 91.4, -1.5, G(47.8), p["grey"], 0.35)
    hall(silo, -78.4, -71.4, 80.6, 88.6, G(47.4), G(51.2), p["grey"], 0.3)
    sashes(w_, [(0, 44.4)], 2.0, 1.3)
    for z in (75.6, 94.6):
        k.box(dark, (0.2, 1.3, 2.0), (-82.15, G(44.4), z))
        for a, b in ((0.0, 0.1), (-1.0, 0.1), (1.0, 0.1)):
            k.box(white, (0.3, 1.4, b), (-82.17, G(44.35), z + a))
        for y in (44.3, 45.0, 45.7):
            k.box(white, (0.3, 0.1, 2.1), (-82.17, G(y), z))
    hall(pale, -69.4, -61.8, 82, 87, G(33.6), G(37.0), tar, 0.3)
    # The covered bridge from the char house over the yard to the gabled one, on a tower of lattice.
    F = edge((-61.2, 86), (-61.2, 133))
    for a, b in (((-61.2, 86), (-61.2, 133)), ((-65.6, 133), (-65.6, 86))):
        plain(shed, edge(a, b), G(30.6), G(33.8))
    k.poly(tar, (-61.0, G(33.8), 86), (-65.8, G(33.8), 86), (-65.8, G(34.1), 133), (-61.0, G(34.1), 133))
    k.poly(dark, (-61.0, G(30.6), 86), (-61.0, G(30.6), 133), (-65.8, G(30.6), 133), (-65.8, G(30.6), 86))
    for f in (0, 1):
        x = -60.95 if f else -65.85
        for y in (30.5, 33.8):
            bar(k, p["steel"], (x, G(y), 86), (x, G(y), 133), 0.3)
        for z in range(90, 131, 8):
            k.box(dark, (0.12, 0.7, 1.5), (x, G(32.7), z))
    legs = [(x, z) for x in (-65.4, -61.4) for z in (125.4, 128.6)]
    for x, z in legs:
        bar(k, soot, (x, 0, z), (x, G(30.5), z), 0.32)
    for i in range(6):
        y0, y1 = i * 4.4 + 0.4, i * 4.4 + 4.8
        for a, b in ((0, 1), (2, 3), (0, 2), (1, 3)):
            a, b = (legs[a], legs[b]) if i % 2 else (legs[b], legs[a])
            bar(k, soot, (a[0], y0, a[1]), (b[0], y1, b[1]), 0.16)
            bar(k, soot, (a[0], y1, a[1]), (b[0], y1, b[1]), 0.18)
    # The long low teal shed before the silos, on the lane, with its little vents.
    n, e, s_, w_ = hall(teal, -97, -86, 77.5, 135, -0.5, G(10.9), tar, 0.45)
    for i in range(11):
        z = 80.5 + i * 5.1
        k.pipe(duct, [(-91.5, G(10.7), z), (-91.5, G(11.7), z)], 0.34, 7)
        k.box(m("glass", 0x53656c, 0.3, 0.1), (0.12, 1.1, 2.4), (-97.02, G(7.6), z))
        k.box(white, (0.16, 0.12, 2.6), (-97.03, G(7.5), z))
    k.box(dark, (0.14, 3.0, 2.6), (-97.03, G(5.2), 106.5))
    # East: the great flat warehouse, and its docks.
    ring = [(2, 50), (85, 50), (85, 104), (65, 104), (65, 108), (2, 108)]
    for a, b in zip(ring, ring[1:] + ring[:1]):
        F = edge(a, b)
        if F.long > 1:
            plain(shed, F, -1.0, G(17.2))
            k.box(p["grey"], (F.long + 0.2, 0.6, 0.4), (0, G(16.9), -0.1), F)
    flat(tar, ring, G(17.0))
    F = edge((2, 50), (85, 50))
    k.box(p["grey"], (62, 0.3, 4.4), (0, G(10.6), 2.3), F)
    for i in range(12):
        k.box(dark if i % 3 else white, (3.4, 3.8, 0.16), (-28 + i * 5.1, 1.0, 0.03), F)
        if i % 3 == 0:
            bar(k, p["steel"], F(-30 + i * 5.4, 0, 4.2), F(-30 + i * 5.4, G(10.6), 4.2), 0.25)
    k.box(p["conc"], (62, 1.0, 1.6), (0, 0, 0.8), F)
    for i in range(10):
        k.box(p["steel"], (2.2, 1.3, 2.2), (9 + (i % 5) * 16, G(17.0), 64 + (i // 5) * 26))
    # North over the yard: the boiler house with its tall stack, its lower wings, a store under a bowed roof.
    n, e, s_, w_ = hall(brick, -71, -39, -41, -18, -1.0, G(17.5), tar, 0.5)
    sashes(n, [(s, 9.5) for s in (-12, -7, -2, 3, 8, 13)], 2.2, 3.6)
    sashes(e, [(s, 9.5) for s in (-7, -2, 3, 8)], 2.2, 3.6)
    louvres(w_, [(-6, 8.5), (0, 8.5), (6, 8.5)], 2.2, 3.4)
    hall(brick, -71.5, -39, -18, -2, -1.0, G(14.5), tar, 0.4)
    n, e, s_, w_ = hall(cream, -73, -62, -2, 18.5, -1.0, G(13.7), tar, 0.4)
    sashes(w_, [(s, y) for s in (-7, -2.4, 2.4, 7) for y in (9.8, 5.6)], 1.7, 2.0)
    n, e, s_, w_ = hall(cream, -55, -41.5, -2, 28.5, -1.0, G(12.0), tar, 0.4)
    sashes(e, [(s, 8.4) for s in (-11, -6, -1, 4, 9)], 2.2, 1.8)
    louvres(e, [(-8, 3.7), (6, 3.7)], 3.4, 3.4)
    sashes(w_, [(s, 8.4) for s in (-11, -6, -1, 4, 9)], 2.2, 1.8)
    hall(pale, -70.5, -51.5, -28, -21, G(17), G(20.3), tar, 0.3)
    k.turned(p["conc"], [(2.0, -1.0), (1.9, 3.0), (1.45, G(54.2)), (1.6, G(54.2)), (1.6, G(54.9)), (1.15, G(54.9)), (1.1, G(50))], 20, (-61, 0, -46.4))
    for y in (16, 27, 38, 49):
        k.turned(soot, [(1.98 - y * 0.0088, G(y)), (2.02 - y * 0.0088, G(y)), (2.02 - y * 0.0088, G(y) + 0.3), (1.95 - y * 0.0088, G(y) + 0.3)], 20, (-61, 0, -46.4))
    k.pipe(duct, [(-61, G(9), -46), (-61, G(9), -40.5)], 1.1, 10)
    r = [(33.0 + 14.0 * (1 - math.cos(math.pi * i / 10)) / 2, 14.4 + 4.3 * math.sin(math.pi * i / 10)) for i in range(11)]
    for (z0, h0), (z1, h1) in zip(r, r[1:]):
        k.poly(p["steel"], (-83, G(h0), z0), (-83, G(h1), z1), (-46.5, G(h1), z1), (-46.5, G(h0), z0))
    for x, f in ((-83, 1), (-46.5, -1)):
        q = [(x, -1.0, 47.0), (x, -1.0, 33.0)] + [(x, G(h), z) for z, h in r]
        shed.poly(*(q[::-1] if f > 0 else q))
        k.box(dark, (0.16, 5.0, 4.6), (x - f * 0.03, 0, 40))
    for a, b in (((-83, 33), (-46.5, 33)), ((-46.5, 47), (-83, 47))):
        plain(shed, edge(a, b), -1.0, G(14.4))
    for x, z, r_, h in ((-16, -53, 17.0, 12.6), (-23.5, -79.5, 8.6, 9.3), (-4, -79.5, 8.6, 9.3)):  # molasses tanks
        if r_ > 10:
            k.turned(p["conc"], [(r_, -0.5), (r_, 1.4), (r_ - 0.4, 1.4), (r_ - 0.4, 0.4)], 32, (x, 0, z))
            r_ = 13.0
        k.turned(p["steel"], [(r_, -0.5), (r_, G(h)), (r_ + 0.12, G(h)), (r_ + 0.12, G(h) + 0.15), (0, G(h) + 0.9)], 32, (x, 0, z))
        guard(k, p["yellow"], [(x + r_ * math.cos(t * math.pi / 8), G(h) + 0.1, z + r_ * math.sin(t * math.pi / 8)) for t in range(17)], 2.6)
        k.pipe(duct, [(x + r_ + 0.4, 0.5, z), (x + r_ + 0.4, G(h) + 1.0, z), (x + r_ - 1.4, G(h) + 1.2, z)], 0.18, 6)
    hall(shed, 44.5, 69, -53, -34, -0.5, G(13.0), tar, 0.4)
    hall(shed, 55, 85, -16, -1, -0.5, G(10.9), tar, 0.3)
    n, e, s_, w_ = hall(shed, 70, 85, -1, 29, -0.5, G(10.9), tar, 0.3)
    for F in (e, w_):
        louvres(F, [(-9, 3.7), (0, 3.7), (9, 3.7)], 4.0, 4.4)
    bar(k, p["steel"], (65, G(12.4), -34), (65, G(12.4), -10), 2.4, 2.4)
    # The melt house, where the raw sugar comes in: a tall steel block, a lower one and the leg's tower between.
    n, e, s_, w_ = hall(pale, 21.5, 49.5, -14.5, 8, -1.0, G(25.8), tar, 0.5)
    sashes(n, [(s, y) for s in (-10, -4, 8) for y in (19, 13)])
    sashes(e, [(s, y) for s in (-7, 0, 7) for y in (19, 13)])
    hall(cream, 22, 49, 8, 15, -1.0, G(16.9), tar, 0.3)
    n, e, s_, w_ = hall(pale, 3, 21, 7, 22, -1.0, G(22), tar, 0.4)
    sashes(s_, [(-5, 16), (0, 16), (5, 16), (-5, 10), (5, 10)])
    sashes(w_, [(-4, 16), (4, 16), (-4, 10), (4, 10)])
    hall(pale, 13, 21, 7, 14, G(21.5), G(32.1), tar, 0.4)
    # The raw sugar's shed: one long steep roof to the ground, a gallery on its ridge.
    x0, x1, xm, z0, z1 = 4.5, 43.5, 24.0, -142.0, -34.5
    for x, f in ((x0, -1), (x1, 1)):
        c = [(x, G(6.4), z1), (x, G(6.4), z0), (xm, G(21.8), z0), (xm, G(21.8), z1)]
        shed.poly(*(c[::-1] if f < 0 else c))
        plain(brick, edge((x0, z1), (x0, z0)) if f < 0 else edge((x1, z0), (x1, z1)), -1.0, G(6.4))
        for i in range(12):                                                                  # its frames, showing outside along the wall
            z = z0 + 1 + i * (z1 - z0 - 2) / 11
            k.box(p["conc"], (0.8, G(6.4) + 0.4, 0.7), (x + f * 0.3, 0, z))
    for z, f in ((z0, 1), (z1, -1)):
        q = [(x1, -1.0, z), (x0, -1.0, z), (x0, G(6.4), z), (xm, G(21.8), z), (x1, G(6.4), z)]
        shed.poly(*(q if f > 0 else q[::-1]))
        k.box(dark, (6.0, 5.6, 0.16), (xm - 8, 0, z - f * 0.05))
    hall(shed, xm - 1.7, xm + 1.7, z0, z1, G(20.6), G(23.6), tar, 0.25)
    hall(shed, xm - 3.6, xm + 3.6, z0 - 5, z0 + 1.6, G(18), G(25.2), tar, 0.3)
    for x in (xm - 3.3, xm + 3.3):
        bar(k, p["steel"], (x, 0, z0 - 4.7), (x, G(18), z0 - 4.7), 0.45)
    # The conveyors: in from the dock, over the yard to the melt house and on to the refinery.
    for a, b, low, bents in (((35, -36.5, G(18.0)), (35, -14.5, G(22.4)), 0.0, 30), ((18.4, -34, G(12.4)), (18.4, 7, G(15.2)), 0.0, 24), ((3, 21, G(13.6)), (-44, 55.3, G(13.2)), 0.0, 24), ((20.6, -146, G(20.4)), (-73.5, -217.5, G(8.4)), 0.0, 24)):
        gallery(k, p, a, b, 3.0, 2.3, 5.5, "steel", bents, low)
    house(k, p, shed, -76, -218, 6.6, 11, 0.0, G(20.6), 4.0, -0.4)
    o = join([s.solid(t) for s, t in ((brick, "brick"), (cream, "cream"), (ochre, "ochre"), (pale, "pale"), (brown, "brown"), (teal, "teal"), (shed, "shed"), (silo, "silo"), (pane, "pane"))] + [k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 8.0, 0.5, 10, True)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [refinery(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-45, 18, 80), 170, ((250, 10), (150, 14), (20, 22), (300, 25)), 1100)
        look(sys.argv[3] + "s", (-20, 10, 136), 48, ((45, 5),), 1100)
        look(sys.argv[3] + "n", (-55, 14, 125), 75, ((225, 10),), 1100)
